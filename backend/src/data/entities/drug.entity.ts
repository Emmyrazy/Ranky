import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity()
export class Drug {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  composition: string;

  @Column({ type: 'int' })
  clinicalScore: number;

  @Column({ type: 'int' })
  sideEffectScore: number;

  @Column({ type: 'int' })
  effectivenessScore: number;

  @CreateDateColumn()
  createdAt: Date;
}
