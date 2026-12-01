import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('Course')
export class CourseGraphqlType {
  @Field(() => Int, { description: 'ID numérico del curso.' })
  id: number;

  @Field({ description: 'Título del curso.' })
  title: string;

  @Field({ description: 'Nivel del curso.' })
  level: string;

  @Field(() => Int, {
    nullable: true,
    description: 'ID de la cuenta docente propietaria; null si no tiene propietario.',
  })
  createdByUserId: number | null;
}
